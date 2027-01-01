window.WPP_AI_GUESS.register("V4", "13329", "SMSG", "OP_1182", {
  opcode: "OP_1182",
  guessedName: "SMSG_CRITERIA_DELETED",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 4 > bytes.length) return null;
    fields.push(["ID", ${readI32(bytes, off)}]); off += 4;
    return {
      title: "SMSG_CRITERIA_DELETED [1182 / 0x049E] (V4 / Build 13329 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
