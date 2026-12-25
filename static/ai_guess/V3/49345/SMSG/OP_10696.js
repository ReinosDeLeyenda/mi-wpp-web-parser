window.WPP_AI_GUESS.register("V3", "49345", "SMSG", "OP_10696", {
  opcode: "OP_10696",
  parse(bytes) {
    if (bytes.length < 16) return null;
    const { readU32 } = window.WPP_AI_GUESS.helpers;
    const rankCount = readU32(bytes, 0);
    const rawStr = new TextDecoder("utf-8", { fatal: false }).decode(bytes.slice(60));
    const rankNames = (rawStr.match(/[A-Za-z][A-Za-z0-9 ']{2,20}/g) || []).slice(0, 10);
    return {
      title: "SMSG_GUILD_RANKS [10696 / 0x29C8] (V3 / Build 49345)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Guild Ranks Count", `${rankCount}`],
        ["Detected Rank Names", rankNames.join(" | ") || "(Parsed)"]
      ]
    };
  }
});