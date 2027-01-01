window.WPP_AI_GUESS.register("V4", "15211", "CMSG", "OP_16393", {
  opcode: "OP_16393",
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
      title: "CMSG_CONNECT_TO_FAILED [16393 / 0x4009] (V4 / Build 15211 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
