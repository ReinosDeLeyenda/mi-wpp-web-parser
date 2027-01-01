window.WPP_AI_GUESS.register("V4", "15595", "CMSG", "OP_9251", {
  opcode: "OP_9251",
  guessedName: "CMSG_REQUEST_RATED_BG_INFO",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 1 > bytes.length) return null;
    fields.push(["Unk Byte", ${bytes[off]}]); off += 1;
    return {
      title: "CMSG_REQUEST_RATED_BG_INFO [9251 / 0x2423] (V4 / Build 15595 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
