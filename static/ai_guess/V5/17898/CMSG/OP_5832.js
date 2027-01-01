window.WPP_AI_GUESS.register("V5", "17898", "CMSG", "OP_5832", {
  opcode: "OP_5832",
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
      title: "CMSG_CONNECT_TO_FAILED [5832 / 0x16C8] (V5 / Build 17898 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
