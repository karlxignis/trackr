import { loadsNotionClientOptions, type NotionClientOptions } from "../../features/notion/notion-client-options.js";
import { loadOutlierDetectionOptions, type OutlierSelectionOptions } from "../../features/outlier/outlier-service-options.js";
import { loadTregClientOptions, type TregClientOptions } from "../../features/treg/treg-client-options.js";

export interface TrackrOptions {
    tregOptions: TregClientOptions;
    notionOptions: NotionClientOptions;
    outlierDetectionOptions: OutlierSelectionOptions;
}
export const loadTrackrOptions = () => {
    return {
        tregOptions: loadTregClientOptions(),
        notionOptions: loadsNotionClientOptions(),
        outlierDetectionOptions: loadOutlierDetectionOptions()
    }
}