window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_2250", {
  opcode: "OP_2250",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readFullGuid } = window.WPP_AI_GUESS.helpers;
  const g = readFullGuid(bytes, 0);
  return [["Member / Guild GUID", g ? g.formatted : "Unknown"]];
})();
    if (!fields) return null;
    return { title: "SMSG_GUILD_MEMBER_DAILY_RESET [2250 / 0x08CA] (V5 / Build 16057)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});