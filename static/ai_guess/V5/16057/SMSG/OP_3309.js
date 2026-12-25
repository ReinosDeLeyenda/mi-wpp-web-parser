window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_3309", {
  opcode: "OP_3309",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32, readPackedGuid } = window.WPP_AI_GUESS.helpers;
  if (bytes.length < 10) return null;
  const recId = readU32(bytes, 0);
  const g = readPackedGuid(bytes, 4);
  return [["Vehicle RecID", `${recId}`], ["Unit GUID", g ? g.formatted : "Unknown"]];
})();
    if (!fields) return null;
    return { title: "SMSG_SET_VEHICLE_REC_ID [3309 / 0x0CED] (V5 / Build 16057)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});