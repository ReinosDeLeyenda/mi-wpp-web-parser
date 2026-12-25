window.WPP_AI_GUESS.register("V4", "15211", "SMSG", "OP_19775", {
  opcode: "OP_19775",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32, readFullGuid } = window.WPP_AI_GUESS.helpers;
  if (bytes.length < 20) return null;
  return [["Vehicle GUID", readFullGuid(bytes, 0)?.formatted || "Unknown"], ["Rec ID", `${readU32(bytes, 16)}`]];
})();
    if (!fields) return null;
    return { title: "SMSG_SET_VEHICLE_REC_ID [19775 / 0x4D3F] (V4 / Build 15211)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});