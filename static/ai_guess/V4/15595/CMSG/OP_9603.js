window.WPP_AI_GUESS.register("V4", "15595", "CMSG", "OP_9603", {
  opcode: "OP_9603",
  guessedName: "CMSG_GROUP_REQUEST_JOIN_UPDATES",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 1 > bytes.length) return null;
    fields.push(["Byte10", ${bytes[off]}]); off += 1;
    return {
      title: "CMSG_GROUP_REQUEST_JOIN_UPDATES [9603 / 0x2583] (V4 / Build 15595 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
