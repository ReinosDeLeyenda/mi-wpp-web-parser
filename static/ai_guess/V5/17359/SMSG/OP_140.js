window.WPP_AI_GUESS.register("V5", "17359", "SMSG", "OP_140", {
  opcode: "OP_140",
  guessedName: "SMSG_UNKNOWN_140",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 4 > bytes.length) return null;
    fields.push(["Int14", ${readI32(bytes, off)}]); off += 4;
    if (off + 4 > bytes.length) return null;
    fields.push(["Unix Time", ${readI32(bytes, off)}]); off += 4;
    return {
      title: "SMSG_UNKNOWN_140 [140 / 0x008C] (V5 / Build 17359 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
