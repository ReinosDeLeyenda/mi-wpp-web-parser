window.WPP_AI_GUESS.register("V5", "16309", "CMSG", "OP_1295", {
  opcode: "OP_1295",
  guessedName: "CMSG_QUERY_COUNTDOWN_TIMER",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 4 > bytes.length) return null;
    fields.push(["TimerType", ${readI32(bytes, off)}]); off += 4;
    return {
      title: "CMSG_QUERY_COUNTDOWN_TIMER [1295 / 0x050F] (V5 / Build 16309 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
