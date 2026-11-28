/**
 * English texts, and the shape every other language must follow (Messages in ./index.ts).
 * Add a key here first; TypeScript then asks for it in id.ts. Placeholders are written {name}.
 */
export const en = {
  language: {
    label: "Language",
    saveFailed: "Your language choice could not be saved. Please try again.",
    unsavedTitle: "Switch language?",
    unsavedBody: "You have unsaved changes on this page. Switching language will discard them.",
    unsavedConfirm: "Switch",
    keepEditing: "Keep editing",
  },
  time: {
    justNow: "Just now",
    minuteAgo: "1 minute ago",
    minutesAgo: "{n} minutes ago",
    hourAgo: "1 hour ago",
    hoursAgo: "{n} hours ago",
    yesterday: "Yesterday",
    daysAgo: "{n} days ago",
  },
} as const;
