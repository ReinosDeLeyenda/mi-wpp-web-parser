window.WPP_AI_GUESS.register("V4", "15211", "SMSG", "OP_11565", {
  opcode: "OP_11565",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32, readPackedGuid } = window.WPP_AI_GUESS.helpers;
  const g = readPackedGuid(bytes, 4);
  return [["Reason", `${readU32(bytes, 0)}`], ["Pet GUID", g ? g.formatted : "Unknown"]];
})();
    if (!fields) return null;
    return { title: "SMSG_PET_TAME_FAILURE [11565 / 0x2D2D] (V4 / Build 15211)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});