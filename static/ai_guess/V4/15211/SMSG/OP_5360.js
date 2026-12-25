window.WPP_AI_GUESS.register("V4", "15211", "SMSG", "OP_5360", {
  opcode: "OP_5360",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32 } = window.WPP_AI_GUESS.helpers;
  if (bytes.length < 12) return null;
  return [["Set Index", `${readU32(bytes, 4)}`], ["Icon / Item ID", `${readU32(bytes, 8)}`]];
})();
    if (!fields) return null;
    return { title: "SMSG_EQUIPMENT_SET_LIST [5360 / 0x14F0] (V4 / Build 15211)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});