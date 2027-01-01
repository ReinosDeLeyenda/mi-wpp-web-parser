window.WPP_AI_GUESS.register("V5", "16981", "SMSG", "OP_4813", {
  opcode: "OP_4813",
  guessedName: "SMSG_USE_EQUIPMENT_SET_RESULT",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 1 > bytes.length) return null;
    fields.push(["Result", ${bytes[off]}]); off += 1;
    return {
      title: "SMSG_USE_EQUIPMENT_SET_RESULT [4813 / 0x12CD] (V5 / Build 16981 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
