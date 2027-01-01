window.WPP_AI_GUESS.register("V5", "17898", "CMSG", "OP_6675", {
  opcode: "OP_6675",
  guessedName: "CMSG_LOG_DISCONNECT",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 4 > bytes.length) return null;
    fields.push(["Reason", ${readU32(bytes, off)} (0x${readU32(bytes, off).toString(16).toUpperCase().padStart(8, '0')})]); off += 4;
    return {
      title: "CMSG_LOG_DISCONNECT [6675 / 0x1A13] (V5 / Build 17898 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
