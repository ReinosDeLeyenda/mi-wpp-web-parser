window.WPP_AI_GUESS.register("V4", "13329", "SMSG", "OP_28532", {
  opcode: "OP_28532",
  guessedName: "SMSG_GUILD_INVITE",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    let sEnd_8 = off; while (sEnd_8 < bytes.length && bytes[sEnd_8] !== 0) sEnd_8++;
    if (sEnd_9 >= bytes.length) return null;
    fields.push(["Invitee Name", new TextDecoder('utf-8').decode(bytes.slice(off, sEnd_10))]); off = sEnd_10 + 1;
    let sEnd_11 = off; while (sEnd_11 < bytes.length && bytes[sEnd_11] !== 0) sEnd_11++;
    if (sEnd_12 >= bytes.length) return null;
    fields.push(["Guild Name", new TextDecoder('utf-8').decode(bytes.slice(off, sEnd_13))]); off = sEnd_13 + 1;
    return {
      title: "SMSG_GUILD_INVITE [28532 / 0x6F74] (V4 / Build 13329 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
