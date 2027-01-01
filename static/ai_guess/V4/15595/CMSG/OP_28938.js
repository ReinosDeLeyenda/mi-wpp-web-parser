window.WPP_AI_GUESS.register("V4", "15595", "CMSG", "OP_28938", {
  opcode: "OP_28938",
  guessedName: "CMSG_TIME_SYNC_RESPONSE_FAILED",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 4 > bytes.length) return null;
    fields.push(["SequenceIndex", ${readU32(bytes, off)} (0x${readU32(bytes, off).toString(16).toUpperCase().padStart(8, '0')})]); off += 4;
    return {
      title: "CMSG_TIME_SYNC_RESPONSE_FAILED [28938 / 0x710A] (V4 / Build 15595 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
