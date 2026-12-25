window.WPP_AI_GUESS.register("V4", "15211", "SMSG", "OP_3347", {
  opcode: "OP_3347",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32, readFullGuid } = window.WPP_AI_GUESS.helpers;
  if (bytes.length < 4) return null;
  const g = bytes.length >= 12 ? readFullGuid(bytes, 4) : null;
  return [["Count / Flags", `${readU32(bytes, 0)}`], ["Pet GUID", g ? g.formatted : "None"]];
})();
    if (!fields) return null;
    return { title: "SMSG_PET_SPELLS_MESSAGE [3347 / 0x0D13] (V4 / Build 15211)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});