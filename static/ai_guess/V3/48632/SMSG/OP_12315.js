window.WPP_AI_GUESS.register("V3", "48632", "SMSG", "OP_12315", {
  opcode: "OP_12315",
  guessedName: "SMSG_CHAT",
  parse(bytes) {
    if (bytes.length < 15) return null;
    const { readGuid128 } = window.WPP_AI_GUESS.helpers;
    const chatType = bytes[0];
    const sender = readGuid128(bytes, 5);
    const asciiMatches = new TextDecoder("latin1").decode(bytes).match(/[A-Za-z0-9_.,!?'" -]{4,}/g) || [];
    const preview = asciiMatches.slice(0, 4).join(" | ");
    return {
      title: "SMSG_CHAT [12315 / 0x301B] (V3 Classic / Build 48632)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Chat Type", `${chatType}`],
        ["First Sender GUID", sender ? sender.formatted : "Unknown"],
        ["Extracted Strings", preview || "(Binary)"]
      ]
    };
  }
});