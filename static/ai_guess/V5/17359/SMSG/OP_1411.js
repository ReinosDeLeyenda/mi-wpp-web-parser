window.WPP_AI_GUESS.register("V5", "17359", "SMSG", "OP_1411", {
  opcode: "OP_1411",
  guessedName: "SMSG_UNKNOWN_1411",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 4 > bytes.length) return null;
    fields.push(["Int10", ${readI32(bytes, off)}]); off += 4;
    if (off + 4 > bytes.length) return null;
    fields.push(["Int14", ${readI32(bytes, off)}]); off += 4;
    return {
      title: "SMSG_UNKNOWN_1411 [1411 / 0x0583] (V5 / Build 17359 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
