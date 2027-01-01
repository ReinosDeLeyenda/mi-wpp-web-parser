window.WPP_AI_GUESS.register("V5", "16309", "CMSG", "OP_487", {
  opcode: "OP_487",
  guessedName: "CMSG_CONNECT_TO_FAILED",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 1 > bytes.length) return null;
    fields.push(["Con", ${dv.getInt8(off)}]); off += 1;
    if (off + 4 > bytes.length) return null;
    fields.push(["Serial", ${readU32(bytes, off)} (0x${readU32(bytes, off).toString(16).toUpperCase().padStart(8, '0')})]); off += 4;
    return {
      title: "CMSG_CONNECT_TO_FAILED [487 / 0x01E7] (V5 / Build 16309 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
