window.WPP_AI_GUESS.register("V4", "15211", "SMSG", "OP_7204", {
  opcode: "OP_7204",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32 } = window.WPP_AI_GUESS.helpers;
  if (bytes.length < 8) return null;
  return [["Event ID", `${readU32(bytes, 0)}`], ["Param", `${readU32(bytes, 4)}`]];
})();
    if (!fields) return null;
    return { title: "SMSG_AREA_TRIGGER_MESSAGE [7204 / 0x1C24] (V4 / Build 15211)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});