window.WPP_AI_GUESS.register("V4", "15211", "SMSG", "OP_1335", {
  opcode: "OP_1335",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32, readFullGuid } = window.WPP_AI_GUESS.helpers;
  if (bytes.length < 18) return null;
  return [["Pet GUID", readFullGuid(bytes, 0)?.formatted || "Unknown"], ["Spell / Flag", `${readU32(bytes, 14)}`]];
})();
    if (!fields) return null;
    return { title: "SMSG_PET_GUIDS_ALT [1335 / 0x0537] (V4 / Build 15211)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});