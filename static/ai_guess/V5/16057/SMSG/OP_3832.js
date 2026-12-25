window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_3832", {
  opcode: "OP_3832",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32 } = window.WPP_AI_GUESS.helpers;
  if (bytes.length < 8) return null;
  return [["Value 1 / Value 2", `${readU32(bytes, 0)} / ${readU32(bytes, 4)}`]];
})();
    if (!fields) return null;
    return { title: "SMSG_CALENDAR_CLEAR_PENDING_ACTION [3832 / 0x0EF8] (V5 / Build 16057)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});