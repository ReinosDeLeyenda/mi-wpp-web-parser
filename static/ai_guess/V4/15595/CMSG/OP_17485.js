window.WPP_AI_GUESS.register("V4", "15595", "CMSG", "OP_17485", {
  opcode: "OP_17485",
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
      title: "CMSG_PING [17485 / 0x444D] (V4 / Build 15595 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
