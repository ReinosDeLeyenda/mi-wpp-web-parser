window.WPP_AI_GUESS.register("V4", "13329", "CMSG", "OP_34858", {
  opcode: "OP_34858",
  guessedName: "CMSG_PING",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 4 > bytes.length) return null;
    fields.push(["Ping", ${readI32(bytes, off)}]); off += 4;
    if (off + 4 > bytes.length) return null;
    fields.push(["Ping Count", ${readI32(bytes, off)}]); off += 4;
    return {
      title: "CMSG_PING [34858 / 0x882A] (V4 / Build 13329 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
