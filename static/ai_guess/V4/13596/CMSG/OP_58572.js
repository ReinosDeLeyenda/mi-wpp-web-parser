window.WPP_AI_GUESS.register("V4", "13596", "CMSG", "OP_58572", {
  opcode: "OP_58572",
  guessedName: "CMSG_TUTORIAL_FLAG",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 4 > bytes.length) return null;
    fields.push(["Flag", ${readI32(bytes, off)}]); off += 4;
    return {
      title: "CMSG_TUTORIAL_FLAG [58572 / 0xE4CC] (V4 / Build 13596 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
