window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_2313", {
  opcode: "OP_2313",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readPackedGuid } = window.WPP_AI_GUESS.helpers;
  const g = readPackedGuid(bytes, 0);
  return [["Unit GUID", g ? g.formatted : "Unknown"]];
})();
    if (!fields) return null;
    return { title: "SMSG_UNIT_SPELLCAST_FAILED_ALT [2313 / 0x0909] (V5 / Build 16057)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});