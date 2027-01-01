window.WPP_AI_GUESS.register("V4", "13596", "CMSG", "OP_13964", {
  opcode: "OP_13964",
  guessedName: "CMSG_GROUP_ACCEPT",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 4 > bytes.length) return null;
    fields.push(["Unk Int32", ${readI32(bytes, off)}]); off += 4;
    return {
      title: "CMSG_GROUP_ACCEPT [13964 / 0x368C] (V4 / Build 13596 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
