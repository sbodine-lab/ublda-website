import { wanted } from "./overhead.ts";

/** Whether to show Ross in deep snow and sunshine whatever the weather is, as
    it was for a day in winter break 2026. ?sky=day-winter still shows it. To
    bring it back for everyone, also answer true between two dates here. */
export const inWinter = () => wanted().includes("winter");
