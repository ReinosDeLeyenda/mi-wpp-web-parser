window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_3515", {
  opcode: "OP_3515",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readPackedGuid } = window.WPP_AI_GUESS.helpers;
  const g = readPackedGuid(bytes, 0); if (!g) return null;
  return [["Unit GUID", g.formatted]];
})();
    if (!fields) return null;
    return { title: "SMSG_ATTACK_STOP [3515 / 0x0DBB] (V5 / Build 16057)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});