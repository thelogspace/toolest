import SwiftUI
import WidgetKit

struct QuickEntry: TimelineEntry { let date: Date }

struct QuickProvider: TimelineProvider {
    func placeholder(in context: Context) -> QuickEntry { QuickEntry(date: Date()) }
    func getSnapshot(in context: Context, completion: @escaping (QuickEntry) -> Void) {
        completion(placeholder(in: context))
    }
    func getTimeline(in context: Context, completion: @escaping (Timeline<QuickEntry>) -> Void) {
        completion(Timeline(entries: [placeholder(in: context)], policy: .never))
    }
}

struct QuickView: View {
    let tools = [("01.02","timer","Süre","Timer"),("04.01","plus.forwardslash.minus","Hesap","Calc"),
                 ("08.01","note.text","Not","Note"),("05.04","qrcode","QR","QR")]
    var body: some View {
        VStack(alignment: .leading,spacing: 14) {
            Text("Toolest").font(.headline)
            HStack {
                ForEach(tools.indices,id: \.self) { i in
                    let tool = tools[i]
                    Link(destination: URL(string: "toolest://open/"+tool.0)!) {
                        VStack(spacing:8) {
                            Image(systemName:tool.1).font(.title2)
                            Text(Locale.current.languageCode == "en" ? tool.3 : tool.2)
                                .font(.caption).lineLimit(1).minimumScaleFactor(0.8)
                        }.frame(maxWidth:.infinity,minHeight:60)
                    }
                }
            }
        }.containerBackground(.fill.tertiary,for:.widget)
    }
}

@main
struct ToolestQuickWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind:"ToolestQuickWidget",provider:QuickProvider()) { _ in QuickView() }
            .configurationDisplayName("Toolest")
            .description("Zamanlayıcı, hesap makinesi, not ve QR.")
            .supportedFamilies([.systemMedium])
    }
}
