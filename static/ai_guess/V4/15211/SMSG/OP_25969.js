window.WPP_AI_GUESS.register("V4", "15211", "SMSG", "OP_25969", {
  opcode: "OP_25969",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32 } = window.WPP_AI_GUESS.helpers;
  if (bytes.length < 16) return null;
  const memberCount = readU32(bytes, 12);
  const txt = new TextDecoder("utf-8", { fatal: false }).decode(bytes.slice(16)).replace(/[\x00-\x1F]+/g, " ").trim();
  return [["Guild Members Count", `${memberCount}`], ["Roster Size", `${bytes.length} bytes`], ["Sample Strings", txt.slice(0, 90) || "None"]];
})();
    if (!fields) return null;
    return { title: "SMSG_GUILD_ROSTER [25969 / 0x6571] (V4 / Build 15211)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});