window.WPP_AI_GUESS.register("V4", "13596", "CMSG", "OP_1614", {
  opcode: "OP_1614",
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
      title: "CMSG_PING [1614 / 0x064E] (V4 / Build 13596 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
