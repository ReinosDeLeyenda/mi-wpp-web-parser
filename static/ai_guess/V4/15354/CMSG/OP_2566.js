window.WPP_AI_GUESS.register("V4", "15354", "CMSG", "OP_2566", {
  opcode: "OP_2566",
  guessedName: "CMSG_SUSPEND_TOKEN_RESPONSE",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 4 > bytes.length) return null;
    fields.push(["Count", ${readU32(bytes, off)} (0x${readU32(bytes, off).toString(16).toUpperCase().padStart(8, '0')})]); off += 4;
    return {
      title: "CMSG_SUSPEND_TOKEN_RESPONSE [2566 / 0x0A06] (V4 / Build 15354 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
