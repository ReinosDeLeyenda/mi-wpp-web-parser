window.WPP_AI_GUESS.register("V5", "17898", "CMSG", "OP_6034", {
  opcode: "OP_6034",
  guessedName: "CMSG_GROUP_REQUEST_JOIN_UPDATES",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 1 > bytes.length) return null;
    fields.push(["Byte10", ${bytes[off]}]); off += 1;
    return {
      title: "CMSG_GROUP_REQUEST_JOIN_UPDATES [6034 / 0x1792] (V5 / Build 17898 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
