window.WPP_AI_GUESS.register("V5", "16981", "CMSG", "OP_8194", {
  opcode: "OP_8194",
  guessedName: "CMSG_LEARN_TALENT",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 4 > bytes.length) return null;
    fields.push(["Talent ID", ${readU32(bytes, off)} (0x${readU32(bytes, off).toString(16).toUpperCase().padStart(8, '0')})]); off += 4;
    if (off + 4 > bytes.length) return null;
    fields.push(["Rank", ${readU32(bytes, off)} (0x${readU32(bytes, off).toString(16).toUpperCase().padStart(8, '0')})]); off += 4;
    return {
      title: "CMSG_LEARN_TALENT [8194 / 0x2002] (V5 / Build 16981 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
