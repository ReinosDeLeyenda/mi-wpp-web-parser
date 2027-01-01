window.WPP_AI_GUESS.register("V5", "17538", "CMSG", "OP_6111", {
  opcode: "OP_6111",
  guessedName: "CMSG_SET_SPECIALIZATION",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 4 > bytes.length) return null;
    fields.push(["Spec Group Id", ${readI32(bytes, off)}]); off += 4;
    return {
      title: "CMSG_SET_SPECIALIZATION [6111 / 0x17DF] (V5 / Build 17538 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
