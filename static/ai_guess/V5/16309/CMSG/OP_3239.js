window.WPP_AI_GUESS.register("V5", "16309", "CMSG", "OP_3239", {
  opcode: "OP_3239",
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
      title: "CMSG_PING [3239 / 0x0CA7] (V5 / Build 16309 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
