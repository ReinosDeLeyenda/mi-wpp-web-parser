window.WPP_AI_GUESS.register("V5", "17538", "CMSG", "OP_2338", {
  opcode: "OP_2338",
  guessedName: "CMSG_ADD_IGNORE",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    let sEnd_8 = off; while (sEnd_8 < bytes.length && bytes[sEnd_8] !== 0) sEnd_8++;
    if (sEnd_9 >= bytes.length) return null;
    fields.push(["Name", new TextDecoder('utf-8').decode(bytes.slice(off, sEnd_10))]); off = sEnd_10 + 1;
    return {
      title: "CMSG_ADD_IGNORE [2338 / 0x0922] (V5 / Build 17538 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
