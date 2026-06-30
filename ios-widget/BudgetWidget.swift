import SwiftUI
import WidgetKit

private let appGroupIdentifier = "group.com.example.couplebudget"
private let snapshotKey = "budget.widget.snapshot"

struct BudgetWidgetSnapshot: Decodable {
  let monthId: String
  let monthlyBudgetCents: Int
  let spentCents: Int
  let remainingCents: Int
  let progress: Double
  let partners: [PartnerTotal]
  let updatedAt: String

  static let placeholder = BudgetWidgetSnapshot(
    monthId: "2026-06",
    monthlyBudgetCents: 350000,
    spentCents: 124500,
    remainingCents: 225500,
    progress: 0.36,
    partners: [
      PartnerTotal(id: "alex", name: "Alex", totalCents: 65000),
      PartnerTotal(id: "jordan", name: "Jordan", totalCents: 59500)
    ],
    updatedAt: "2026-06-30T00:00:00Z"
  )
}

struct PartnerTotal: Decodable {
  let id: String
  let name: String
  let totalCents: Int
}

struct BudgetEntry: TimelineEntry {
  let date: Date
  let snapshot: BudgetWidgetSnapshot
}

struct BudgetProvider: TimelineProvider {
  func placeholder(in context: Context) -> BudgetEntry {
    BudgetEntry(date: Date(), snapshot: .placeholder)
  }

  func getSnapshot(in context: Context, completion: @escaping (BudgetEntry) -> Void) {
    completion(BudgetEntry(date: Date(), snapshot: loadSnapshot()))
  }

  func getTimeline(in context: Context, completion: @escaping (Timeline<BudgetEntry>) -> Void) {
    let entry = BudgetEntry(date: Date(), snapshot: loadSnapshot())
    let nextRefresh = Calendar.current.date(byAdding: .minute, value: 30, to: Date()) ?? Date()

    completion(Timeline(entries: [entry], policy: .after(nextRefresh)))
  }

  private func loadSnapshot() -> BudgetWidgetSnapshot {
    guard
      let defaults = UserDefaults(suiteName: appGroupIdentifier),
      let json = defaults.string(forKey: snapshotKey),
      let data = json.data(using: .utf8),
      let snapshot = try? JSONDecoder().decode(BudgetWidgetSnapshot.self, from: data)
    else {
      return .placeholder
    }

    return snapshot
  }
}

struct BudgetWidgetView: View {
  let entry: BudgetEntry

  var body: some View {
    VStack(alignment: .leading, spacing: 10) {
      HStack(alignment: .firstTextBaseline) {
        VStack(alignment: .leading, spacing: 2) {
          Text("Couple Budget")
            .font(.caption)
            .foregroundStyle(.secondary)
          Text(monthName(entry.snapshot.monthId))
            .font(.headline)
        }
        Spacer()
        Text("\(Int(entry.snapshot.progress * 100))%")
          .font(.headline.monospacedDigit())
          .foregroundStyle(.blue)
      }

      ProgressView(value: min(max(entry.snapshot.progress, 0), 1))
        .tint(.blue)

      HStack {
        totalBlock(title: "Spent", cents: entry.snapshot.spentCents)
        Spacer()
        totalBlock(title: "Left", cents: entry.snapshot.remainingCents)
      }

      Divider()

      ForEach(entry.snapshot.partners.prefix(2), id: \.id) { partner in
        HStack {
          Text(partner.name)
            .font(.caption)
            .foregroundStyle(.secondary)
          Spacer()
          Text(money(partner.totalCents))
            .font(.caption.weight(.semibold))
            .monospacedDigit()
        }
      }
    }
    .padding()
    .widgetBackground()
  }

  private func totalBlock(title: String, cents: Int) -> some View {
    VStack(alignment: .leading, spacing: 2) {
      Text(title)
        .font(.caption2)
        .foregroundStyle(.secondary)
      Text(money(cents))
        .font(.subheadline.weight(.bold))
        .monospacedDigit()
        .foregroundStyle(cents < 0 ? Color.red : Color.primary)
    }
  }

  private func money(_ cents: Int) -> String {
    let formatter = NumberFormatter()
    formatter.numberStyle = .currency
    formatter.maximumFractionDigits = 0
    formatter.minimumFractionDigits = 0

    return formatter.string(from: NSNumber(value: Double(cents) / 100)) ?? "$0"
  }

  private func monthName(_ monthId: String) -> String {
    let formatter = DateFormatter()
    formatter.dateFormat = "yyyy-MM"

    guard let date = formatter.date(from: monthId) else {
      return monthId
    }

    formatter.dateFormat = "MMM yyyy"
    return formatter.string(from: date)
  }
}

struct BudgetWidget: Widget {
  let kind = "BudgetWidget"

  var body: some WidgetConfiguration {
    StaticConfiguration(kind: kind, provider: BudgetProvider()) { entry in
      BudgetWidgetView(entry: entry)
    }
    .configurationDisplayName("Couple Budget")
    .description("See your monthly spending and remaining budget at a glance.")
    .supportedFamilies([.systemSmall, .systemMedium])
  }
}

@main
struct BudgetWidgetBundle: WidgetBundle {
  var body: some Widget {
    BudgetWidget()
  }
}

private extension View {
  @ViewBuilder
  func widgetBackground() -> some View {
    if #available(iOSApplicationExtension 17.0, *) {
      containerBackground(.fill.tertiary, for: .widget)
    } else {
      background(Color(.systemBackground))
    }
  }
}
