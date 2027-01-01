window.WPP_AI_GUESS.register("V4", "13329", "CMSG", "OP_25973", {
  opcode: "OP_25973",
  guessedName: "CMSG_GROUP_DISBAND",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 1 > bytes.length) return null;
    fields.push(["Byte10", ${bytes[off]}]); off += 1;
    return {
      title: "CMSG_GROUP_DISBAND [25973 / 0x6575] (V4 / Build 13329 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
