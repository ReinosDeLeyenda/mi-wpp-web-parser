window.WPP_AI_GUESS.register("V4", "13596", "SMSG", "OP_66137", {
  opcode: "OP_66137",
  guessedName: "SMSG_UNKNOWN_1317",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 4 > bytes.length) return null;
    fields.push(["Int10", ${readI32(bytes, off)}]); off += 4;
    return {
      title: "SMSG_UNKNOWN_1317 [66137 / 0x10259] (V4 / Build 13596 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
