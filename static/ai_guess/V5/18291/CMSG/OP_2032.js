window.WPP_AI_GUESS.register("V5", "18291", "CMSG", "OP_2032", {
  opcode: "OP_2032",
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
      title: "CMSG_ALTER_APPEARANCE [2032 / 0x07F0] (V5 / Build 18291 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
