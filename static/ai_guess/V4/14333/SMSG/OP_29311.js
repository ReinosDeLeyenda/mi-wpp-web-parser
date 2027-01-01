window.WPP_AI_GUESS.register("V4", "14333", "SMSG", "OP_29311", {
  opcode: "OP_29311",
  guessedName: "SMSG_USE_EQUIPMENT_SET_RESULT",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 1 > bytes.length) return null;
    fields.push(["Result", ${bytes[off]}]); off += 1;
    return {
      title: "SMSG_USE_EQUIPMENT_SET_RESULT [29311 / 0x727F] (V4 / Build 14333 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
