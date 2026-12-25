window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_3372", {
  opcode: "OP_3372",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32, readFullGuid } = window.WPP_AI_GUESS.helpers;
  if (bytes.length < 12) return null;
  return [["Pet GUID", readFullGuid(bytes, 0)?.formatted || "Unknown"], ["Count", `${readU32(bytes, 8)}`]];
})();
    if (!fields) return null;
    return { title: "SMSG_PET_GUIDS [3372 / 0x0D2C] (V5 / Build 16057)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});