window.WPP_AI_GUESS.register("V4", "14545", "SMSG", "OP_58478", {
  opcode: "OP_58478",
  guessedName: "SMSG_TIME_SYNC_REQUEST",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 4 > bytes.length) return null;
    fields.push(["Count", ${readI32(bytes, off)}]); off += 4;
    return {
      title: "SMSG_TIME_SYNC_REQUEST [58478 / 0xE46E] (V4 / Build 14545 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
