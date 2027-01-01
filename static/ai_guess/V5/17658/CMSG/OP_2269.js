window.WPP_AI_GUESS.register("V5", "17658", "CMSG", "OP_2269", {
  opcode: "OP_2269",
  guessedName: "CMSG_QUERY_COUNTDOWN_TIMER",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 4 > bytes.length) return null;
    fields.push(["TimerType", ${readI32(bytes, off)}]); off += 4;
    return {
      title: "CMSG_QUERY_COUNTDOWN_TIMER [2269 / 0x08DD] (V5 / Build 17658 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
