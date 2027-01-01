window.WPP_AI_GUESS.register("V5", "17538", "CMSG", "OP_5069", {
  opcode: "OP_5069",
  guessedName: "CMSG_VIOLENCE_LEVEL",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 1 > bytes.length) return null;
    fields.push(["Level", ${bytes[off]}]); off += 1;
    return {
      title: "CMSG_VIOLENCE_LEVEL [5069 / 0x13CD] (V5 / Build 17538 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
