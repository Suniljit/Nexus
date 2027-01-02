// Reads one stretch of time from Apple Calendar and prints it as JSON. The Mac
// app runs this as a separate program, because Electron cannot reach EventKit.
//
//   nexus-calendar <start> <end> [--request]
//
// <start> and <end> are seconds since 1970. With --request, macOS asks the user
// for access if it has not yet; without it, nothing ever pops up.
//
// Only what is listed in `Event` leaves the calendar. Attachments and attendees
// are never read out.
import AppKit
import EventKit
import Foundation

struct CalendarInfo: Encodable {
  let id: String
  let title: String
  let color: String
}

struct Event: Encodable {
  let id: String
  let calendarId: String
  let title: String
  let start: Double
  let end: Double
  let allDay: Bool
  let location: String
  let notes: String
}

struct Reply: Encodable {
  let status: String
  var calendars: [CalendarInfo]? = nil
  var events: [Event]? = nil
}

func finish(_ reply: Reply) -> Never {
  do {
    FileHandle.standardOutput.write(try JSONEncoder().encode(reply))
    exit(0)
  } catch {
    FileHandle.standardError.write(Data("\(error)\n".utf8))
    exit(1)
  }
}

func hasFullAccess() -> Bool {
  let status = EKEventStore.authorizationStatus(for: .event)
  if #available(macOS 14.0, *) {
    return status == .fullAccess
  }
  return status == .authorized
}

func requestAccess() {
  let done = DispatchSemaphore(value: 0)
  let store = EKEventStore()
  if #available(macOS 14.0, *) {
    store.requestFullAccessToEvents { _, _ in done.signal() }
  } else {
    store.requestAccess(to: .event) { _, _ in done.signal() }
  }
  done.wait()
}

func hex(_ color: NSColor?) -> String {
  guard let rgb = color?.usingColorSpace(.sRGB) else { return "#808080" }
  return String(
    format: "#%02x%02x%02x",
    Int((rgb.redComponent * 255).rounded()),
    Int((rgb.greenComponent * 255).rounded()),
    Int((rgb.blueComponent * 255).rounded()))
}

let arguments = CommandLine.arguments
guard arguments.count >= 3, let from = Double(arguments[1]), let to = Double(arguments[2]) else {
  FileHandle.standardError.write(Data("usage: nexus-calendar <start> <end> [--request]\n".utf8))
  exit(2)
}

if EKEventStore.authorizationStatus(for: .event) == .notDetermined {
  if !arguments.contains("--request") {
    finish(Reply(status: "not-asked"))
  }
  requestAccess()
}
if !hasFullAccess() {
  finish(Reply(status: "denied"))
}

// Made after access is granted: a store made before sees no calendars.
let store = EKEventStore()
let calendars = store.calendars(for: .event).map {
  CalendarInfo(id: $0.calendarIdentifier, title: $0.title, color: hex($0.color))
}
let predicate = store.predicateForEvents(
  withStart: Date(timeIntervalSince1970: from),
  end: Date(timeIntervalSince1970: to),
  calendars: nil)
let events = store.events(matching: predicate)
  .filter { event in
    // Leave out meetings that were called off or that the user turned down.
    event.status != .canceled
      && !(event.attendees ?? []).contains {
        $0.isCurrentUser && $0.participantStatus == .declined
      }
  }
  .map { event in
    Event(
      id: event.eventIdentifier ?? event.calendarItemIdentifier,
      calendarId: event.calendar.calendarIdentifier,
      title: event.title ?? "",
      start: event.startDate.timeIntervalSince1970 * 1000,
      end: event.endDate.timeIntervalSince1970 * 1000,
      allDay: event.isAllDay,
      location: event.location ?? "",
      notes: String((event.notes ?? "").prefix(4000)))
  }

finish(Reply(status: "ok", calendars: calendars, events: events))
