window.WPP_AI_GUESS.register("V3", "48632", "SMSG", "OP_10725", {
  opcode: "OP_10725",
  guessedName: "SMSG_QUERY_GUILD_INFO_RESPONSE",
  parse(bytes) {
    if (bytes.length < 20) return null;
    const { readGuid128 } = window.WPP_AI_GUESS.helpers;
    const g = readGuid128(bytes, 0);
    const strs = new TextDecoder("latin1").decode(bytes.slice(16)).match(/[A-Za-z0-9 .'-]{3,32}/g) || [];
    const guildName = strs.length ? strs[strs.length - 1] : "Unknown";
    return {
      title: "SMSG_QUERY_GUILD_INFO_RESPONSE [10725 / 0x29E5] (V3 Classic / Build 48632)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Guild GUID", g ? g.formatted : "Unknown"],
        ["Guild Name", guildName],
        ["Ranks / Strings", strs.slice(0, 6).join(", ")]
      ]
    };
  }
});