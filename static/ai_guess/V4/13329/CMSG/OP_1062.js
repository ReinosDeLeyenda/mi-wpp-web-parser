window.WPP_AI_GUESS.register("V4", "13329", "CMSG", "OP_1062", {
  opcode: "OP_1062",
  guessedName: "CMSG_ALTER_APPEARANCE",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 4 > bytes.length) return null;
    fields.push(["Hair Style", ${readI32(bytes, off)}]); off += 4;
    if (off + 4 > bytes.length) return null;
    fields.push(["Hair Color", ${readI32(bytes, off)}]); off += 4;
    if (off + 4 > bytes.length) return null;
    fields.push(["Facial Hair", ${readI32(bytes, off)}]); off += 4;
    if (off + 4 > bytes.length) return null;
    fields.push(["Skin Color", ${readI32(bytes, off)}]); off += 4;
    return {
      title: "CMSG_ALTER_APPEARANCE [1062 / 0x0426] (V4 / Build 13329 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
