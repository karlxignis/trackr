import { loadsNotionClientOptions, type NotionClientOptions } from "../../features/notion/notion-client-options.js";
import { loadBreakoutDetectionOptions, type BreakoutDetectionOptions } from "../../features/breakout/breakout-service-options.js";
import { loadTelegramOptions, type TelegramClientOptions } from "../../features/telegram/telegram-client-options.js";
import { loadTregClientOptions, type TregClientOptions } from "../../features/treg/treg-client-options.js";

export interface TrackrOptions {
    tregOptions: TregClientOptions;
    notionOptions: NotionClientOptions;
    breakoutDetectionOptions: BreakoutDetectionOptions;
    telegramOptions?: TelegramClientOptions;
}

export const loadTrackrOptions = (sandbox = false): TrackrOptions => {
    return {
        tregOptions: loadTregClientOptions(),
        notionOptions: loadsNotionClientOptions(),
        breakoutDetectionOptions: loadBreakoutDetectionOptions(),
        ...(!sandbox && { telegramOptions: loadTelegramOptions() }),
    };
};
