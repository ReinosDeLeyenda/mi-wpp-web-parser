window.WPP_AI_GUESS.register("V5", "16057", "CMSG", "OP_2159", {
  opcode: "OP_2159",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32 } = window.WPP_AI_GUESS.helpers;
  if (bytes.length < 8) return null;
  return [["Faction ID", `${readU32(bytes, 0)}`], ["Flags", `${readU32(bytes, 4)}`]];
})();
    if (!fields) return null;
    return { title: "CMSG_SET_FACTION_AT_WAR [2159 / 0x086F] (V5 / Build 16057)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});